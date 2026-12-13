package scripts;

import openfl.Lib;
import openfl.display.Bitmap;
import openfl.display.BitmapData;
import openfl.display.Loader;
import openfl.display.Sprite;
import openfl.events.Event;
import openfl.events.ProgressEvent;
import openfl.events.MouseEvent;
import openfl.geom.Rectangle;
import openfl.text.TextField;
import openfl.text.TextFormat;
import openfl.net.URLRequest;

import com.stencyl.Config;
import com.stencyl.Engine;
import com.stencyl.utils.Utils;
import openfl.display.BitmapData;
import com.stencyl.behavior.Script.*;
import com.stencyl.utils.motion.*;
import haxe.Timer;


@:access(openfl.display.LoaderInfo)

class StencylPreloader extends Sprite
{
	#if(flash || js)
	
	private var barBorder:Sprite;
	private var background:Sprite;
	private var bar:Sprite;	
	private var barWidth:Int;
	private var barHeight:Int;
	var images:Array<Sprite>;

	private var locked:Bool;
	
	#end
	
	public var onComplete = new lime.app.Event<Void->Void>();
	private var adPlaying:Bool;
	private var ready:Bool;

	var tf:TextField;
	var idx:Int;
	var textx:Array<String>;
	var bars:Array<Sprite>;

	var textIndex:Int;
	//var timer:Timer;


	
	public function new()
	{
		super();
		
		Lib.current.addChild(this);
		
		#if(flash || js)
		
		locked = false;
		
		var gameScale = Engine.SCALE;
	
		var backgroundColor = 0x25273C;
	
		background = new Sprite();
		background.graphics.beginFill(backgroundColor, 1);
		background.graphics.drawRect(0, 0, getWidth(), getHeight());
		addChild(background);
		
		//if([BACKGROUND_IMAGE])
		{
			bar = new Sprite();
			bar.graphics.beginFill(0xA61E27, 1);
			//bar.graphics.drawRect(0, 0, 10, 10);
			bar.graphics.drawRoundRect(0, 0, 128, 12, 9, 9);
			bar.graphics.endFill();
			//bar.x = 209;
			bar.x = 81;
			bar.y = 315;
			bar.width = 128;

			addChild(bar);

			Utils.getConfigBitmap("config/preloader-bg.png")
				.onComplete(function (bmp) {
					var w = bmp.width;

					bmp.x = getWidth()/2 - w/2;
					addChild(bmp);
					

					var timer = new Timer(32);
					timer.run = function(){
						
						if (bar.x > 337)
							bar.x = 81;
						bar.x+=5;

					}
					
			});
		}
		
		#end
	}
	
	#if(flash || js)
	
	
	public function getWidth():Float
	{
		return Universal.windowWidth;
	}
	
	public function getHeight():Float
	{
		return Universal.windowHeight;
	}
	
	#if(flash)
	[CUSTOM_IMPL]
	#end
	
	#end

	
	public function onUpdate(loaded:Int, total:Int)
	{
		#if !flash
		Lib.current.loaderInfo.__update (loaded, total);
		#end
		
		#if(flash || js)
		var percentLoaded = loaded / total;
	
		if(percentLoaded > 1)
		{
			percentLoaded == 1;
		}
	
		#end
	}
	
	public function onLoaded()
	{
		#if !flash
		Lib.current.loaderInfo.__complete ();
		#end
		
		ready = true;
		if(!adPlaying)
		{
			unload();
		}
	}
	
	public function adFinished()
	{
		adPlaying = false;
		if(ready)
		{
			unload();
		}
	}
	
	public function unload()
	{
		

		new scripts.SplashBox();
		
		if(parent == Lib.current)
		{
			Lib.current.removeChild(this);
		}
		
		Lib.current.stage.focus = null;
		
		onComplete.dispatch();
	}
}